const art = {
  terrace:
    '<path fill="#915137" d="M19 54h85v17H19Z"/><path fill="#dfa361" d="m19 54 13-17h61l11 17Z"/><path stroke="#805134" stroke-width="5" d="M23 55V29m74 26V29M38 68V43m44 25V43M16 42h88"/><path stroke="#fff3c5" stroke-width="3" d="M15 39h90"/><path fill="#bc5341" d="M48 30h24l-3 15H51Z"/><circle cx="60" cy="25" r="10" fill="#488449"/><circle cx="54" cy="22" r="5" fill="#fff1b2"/><circle cx="65" cy="19" r="6" fill="#ef7957"/>',
  fire: '<ellipse cx="60" cy="59" rx="40" ry="14" fill="#675343" stroke="#a2a196" stroke-width="7"/><path stroke="#b67141" stroke-width="10" stroke-linecap="round" d="m33 50 52 14m-48 0 49-16"/><path fill="#eb642b" d="M58 7q27 18 14 31l9-6q11 26-19 29-31 0-21-35l10 11Q65 22 58 7"/><path fill="#ffda54" d="M58 30q-22 29 3 30 18-5 4-23l-2 8Z"/>',
  shed:
    '<path fill="#553624" stroke="#b86b3b" stroke-width="5" d="M21 30h78v36H21Z"/><path fill="#944936" d="M12 32 32 13h59l17 19Z"/><path stroke="#f5d59d" stroke-width="4" d="M11 32h98"/>' +
    Array.from(
      { length: 15 },
      (_, i) =>
        '<circle cx="' +
        (32 + (i % 5) * 13.6 + (Math.floor(i / 5) % 2) * 3) +
        '" cy="' +
        (59 - 10.7 * Math.floor(i / 5)) +
        '" r="6.4" fill="' +
        (i % 2 ? '#e3aa60' : '#f3cb8a') +
        '" stroke="#744229"/>',
    ).join(''),
  annex:
    '<path fill="#a74832" d="M26 66V33l25-18 44 19v32Z"/><path fill="#763322" d="M75 37h20v29H75Z"/><path fill="#495e4a" d="m13 38 36-28h34l26 28H78L49 17 23 38Z"/><path stroke="#ffeac1" stroke-width="4" d="m17 39 32-26 32 26"/><path fill="#493029" stroke="#f7e6bd" stroke-width="3" d="M34 67V42h14v25Z"/><path fill="#ffcd52" stroke="#ffedce" stroke-width="3" d="M55 42h14v13H55ZM81 42h9v13h-9Z"/>',
  pier: '<path fill="#945632" d="M14 80 48 28H73L105 80Z"/><path stroke="#e8aa68" stroke-width="7" d="M47 32h27M42 41h37M36 50h49M31 60h59M23 71h74"/><path stroke="#70432b" stroke-width="7" d="M26 68V38M94 68V38M44 40V18M76 40V18"/><path stroke="#ffedb7" stroke-width="3" d="M22 39h8m60 0h8M40 19h8m24 0h8"/>',
  boat: '<path fill="#96472e" stroke="#6b3828" stroke-width="3" d="M10 39q45-16 99-9L91 57q-68 21-81-18Z"/><path fill="#ffd593" d="M8 36Q61 20 111 28L99 40Q42 56 8 36Z"/><path fill="#9a5530" d="M24 36q35-9 76-6-47 21-76 6"/><path stroke="#f5ca89" stroke-width="4" d="m43 33 8 10m16-13 9 9M43 30l41 33"/><path stroke="#ffe0a1" stroke-width="7" d="m78 59 14 11"/>',
}
export function yardCard(key, name, label) {
  return (
    '<svg viewBox="0 0 120 80" aria-hidden="true"><path fill="#79ad9d" d="M-100 49 4 20 30 38 69 9 117 37 220 18V80H-100Z"/><circle fill="#ffe294" cx="103" cy="14" r="9"/><path fill="' +
    (key === 'boat' || key === 'pier' ? '#61b9c7' : '#a4c963') +
    '" d="M-100 44Q25 41 220 47V80H-100Z"/><ellipse cx="60" cy="65" rx="47" ry="6" fill="#162a27" opacity=".21"/>' +
    art[key] +
    '</svg><b>' +
    name +
    '</b><small>' +
    label +
    '</small>'
  )
}
