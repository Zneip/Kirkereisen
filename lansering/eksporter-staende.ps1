$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$ff='.\node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe'
$probe='.\node_modules\@ffprobe-installer\win32-x64\ffprobe.exe'
$source='..\..\..\Kirkereisen-lansering-1080p.mp4'
$output='..\..\..\Kirkereisen-lansering-9x16.mp4'
if (!(Test-Path -LiteralPath $source)) { throw 'Mangler den liggende filmen med ferdig lydspor.' }
if (Test-Path -LiteralPath $output) { throw 'Velg et nytt filnavn før du lager en ny stående utgave.' }
if ((Get-ChildItem -LiteralPath frames\portrait -Filter '*.jpg' -File).Count -ne 1200) {throw 'Kontroller opptaket. Det skal være 1200 bilder.'}
& $ff -nostdin -loglevel error -n -framerate 30 -start_number 0 -i 'frames/portrait/%05d.jpg' -i $source -map 0:v:0 -map 1:a:0 -vf 'scale=1080:1920:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1' -c:v libx264 -threads 10 -profile:v high -level:v 4.1 -preset medium -crf 17 -maxrate 16M -bufsize 28M -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a copy -metadata title="Kirkereisen – Fra Frosta til Vera" -metadata comment="14 kirker. Tre kommuner. Ett stort eventyr. reise.kirkepass.no" -movflags +faststart $output
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $probe -v error -show_entries format=duration,size:stream=width,height,r_frame_rate,nb_frames,codec_name,sample_rate,channels,duration -of compact $output
& $ff -loglevel error -nostdin -xerror -i $output -f null -
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $ff -loglevel error -y -ss 1.64 -i $output -frames:v 1 -vf scale=720:1280 -q:v 2 proofs/portrait/forside-staende.jpg
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }