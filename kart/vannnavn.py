"""Attach names to the actual lake polygons and river samples. Only used for a map rebuild."""

import json, sqlite3
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import shapely as sh

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "dist/vannkilder"
SSR = "https://ws.geonorge.no/stedsnavn/v1/sted"
ELVIS = "https://kart.nve.no/enterprise/rest/services/Elvenett1/MapServer/2/query"


def source(file, api, **params):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / file
    if path.is_file():
        return json.loads(path.read_bytes())
    url = api + "?" + urlencode(params)
    with urlopen(
        Request(url, headers={"User-Agent": "Kirkereisen/0.33"}), timeout=45
    ) as response:
        raw = response.read()
    result = json.loads(raw)
    if "error" in result:
        raise ValueError(result["error"])
    path.write_bytes(raw)
    return result


def lake_names():
    seen = set()
    for knr in [5036, 5037, 5038]:
        for kind in ["tjern", "innsjø", "vann", "dam"]:
            page = 1
            while True:
                data = source(
                    f"{knr}-{kind}-{page}.json",
                    SSR,
                    knr=knr,
                    navneobjekttype=kind,
                    utkoordsys=25833,
                    treffPerSide=500,
                    side=page,
                )
                for s in data["navn"]:
                    if s["stedsnummer"] in seen or s["stedstatus"] != "aktiv":
                        continue
                    seen.add(s["stedsnummer"])
                    names = [
                        a
                        for a in s["stedsnavn"]
                        if a["språk"] == "Norsk"
                        and a["navnestatus"] == "hovednavn"
                        and a["skrivemåtestatus"] not in ["avslått", "historisk"]
                    ]
                    if not names:
                        continue
                    chosen = next(
                        (
                            a
                            for a in names
                            if a["skrivemåtestatus"]
                            in ["vedtatt", "godkjent og prioritert"]
                        ),
                        names[0],
                    )
                    ref = s["representasjonspunkt"]
                    yield chosen["skrivemåte"], sh.Point(ref["øst"], ref["nord"])
                if page * 500 >= data["metadata"]["totaltAntallTreff"]:
                    break
                page += 1


def river_lines():
    page = 0
    while True:
        data = source(
            f"elvenett-{page}.json",
            ELVIS,
            f="json",
            where="elvenavn IS NOT NULL",
            geometry="276270,7049916,378671,7089916",
            geometryType="esriGeometryEnvelope",
            inSR=25833,
            outSR=25833,
            spatialRel="esriSpatialRelIntersects",
            outFields="elvenavn",
            returnGeometry="true",
            geometryPrecision=1,
            resultRecordCount=2000,
            resultOffset=page * 2000,
            orderByFields="objectid",
        )
        for f in data["features"]:
            for path in f["geometry"]["paths"]:
                yield f["attributes"]["elvenavn"], sh.LineString(path)
        if not data.get("exceededTransferLimit"):
            break
        page += 1


def local_name(name, x, z):
    # ELVIS follows a drainage system through several locally named reaches.
    # Split at the confluence with Inna, or at the lakes separating two reaches.
    if name == "Verdalsvassdraget":
        if x >= 1337:
            return "Strådøla"
        if x > 1250:
            return ""
        return "Helgåa" if x > 580.6 else "Verdalselva"
    if name == "Levangervassdraget":
        return "Levangerelva" if z < 100 else "Tomtvasselva"
    if name == "Inna" and x > 1100:
        return "Bellingsåa"
    if name == "HOPLA":
        if x < -400:
            return "Hoplaelva"
        return "Fossingelva" if x < -200 else "Grønningselva"
    if name == "MØLNÅA":
        return "Ringfosselva" if z < 430 else ""
    if name == "Figga":
        return "Lundselva"
    if name == "Trangdøla":
        return "Trongdøla"
    return (
        name
        if name
        in {
            "Forra",
            "Glunka",
            "Heståa",
            "Hottranelva",
            "Inna",
            "Juldøla",
            "Kverna",
            "Malsåa",
            "Rinnelva",
            "Skjækra",
            "Sørelva",
            "Tverråa",
            "Åselva",
            "Dyåa",
        }
        else ""
    )


def spans(nodes, ids):
    # Only wet nodes of this type are queried. No need to record intervening dry land.
    start = np.r_[True, np.diff(ids) != 0]
    return np.column_stack([nodes[start], ids[start]]).ravel().tolist()


def save_names(code, x0, z0):
    def samples(kind):
        rows, cols = np.where((code >> 6) == kind)
        points = sh.points(317230.88 + (x0 + cols) * 40, 7073916.23 - (z0 + rows) * 40)
        return rows * code.shape[1] + cols, points, x0 + cols, z0 + rows

    # Retain the N50 basin identity and area, even if the smoothed shores touch.
    basins, shapes = [], []
    with sqlite3.connect(ROOT / "kart/kirkepass-kartlag.gpkg") as db:
        for b, name in db.execute("select geom,navn from Innsjoer order by fid"):
            part = sh.from_wkb(b[8 + [0, 32, 48, 48, 64][(b[3] >> 1) & 7] :])
            for p in part.geoms:
                if p.area > 12000:
                    shapes.append(p)
                    basins.append([name or "", round(p.area / 10000, 1)])
    tree = sh.STRtree(shapes)
    found = {}
    for name, point in lake_names():
        for k in tree.query(point, predicate="within"):
            found.setdefault(k, set()).add(name)
    for k, values in found.items():
        # Two SSR records on the same 5.1 ha pond in Frosta (316034 and 263771).
        # Apply the local spelling only here, never to the namesakes in Levanger.
        if values == {"Skardstjønna", "Skardtjønna"} and shapes[k].contains(sh.Point(296001.18,7064259.37)):
            basins[k][0] = "Skardstjønna"
        elif not basins[k][0] and len(values) == 1:
            basins[k][0] = next(iter(values))
    nodes, points, _, _ = samples(2)
    unique, ids = np.unique(tree.nearest(points), return_inverse=True)
    lakes = [basins[k] for k in unique]
    result = dict(lakes=lakes, spans=spans(nodes, ids))

    # Do not extend the nearest known name across an unrelated unnamed tributary.
    nodes, points, x, z = samples(3)
    names, lines = zip(*river_lines())
    lines = np.array(lines)
    idx = sh.STRtree(lines).nearest(points)
    distance = sh.distance(points, lines[idx])
    labels = [
        local_name(names[i], a, b) if d <= 110 else ""
        for i, a, b, d in zip(idx, x, z, distance)
    ]
    rivers, ids = np.unique(labels, return_inverse=True)
    result.update(rivers=rivers.tolist(), riverSpans=spans(nodes, ids))
    print(
        "Lakes",
        len(lakes),
        "named",
        sum(bool(a) for a, _ in lakes),
        "rivers",
        sum(bool(r) for r in rivers),
    )
    (ROOT / "src/fiskevann.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )
