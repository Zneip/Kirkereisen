$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$python=Join-Path $env:ProgramFiles 'Blender Foundation\Blender 5.3\5.3\python\bin\python.exe'
if (!(Test-Path -LiteralPath $python)) { $python='python' }
$env:ELECTRON_RUN_AS_NODE=$null
& .\node_modules\electron\dist\electron.exe .\capture.cjs movie alle 2560 30 2>&1 | ForEach-Object { "$_" }
if ($LASTEXITCODE -ne 0) {exit $LASTEXITCODE}
& $python -X utf8 musikk.py
if ($LASTEXITCODE -ne 0) {exit $LASTEXITCODE}
$ff='.\node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe'; $probe='.\node_modules\@ffprobe-installer\win32-x64\ffprobe.exe'; & $ff -nostdin -loglevel error -y -framerate 30 -start_number 0 -i "frames/%05d.jpg" -frames:v 1200 -vf "scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1" -an -c:v libx264 -threads 10 -profile:v high -level:v 4.1 -preset medium -crf 16 -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart bilde.mp4; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-Item bilde.mp4 | Select-Object Length
$ff='.\node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe'; $probe='.\node_modules\@ffprobe-installer\win32-x64\ffprobe.exe'; $top=Resolve-Path ..\..\..; $hd=Join-Path $top 'Kirkereisen-lansering-1080p.mp4'; $share=Join-Path $top 'Kirkereisen-lansering-720p.mp4'
& $ff -loglevel error -nostdin -n -i bilde.mp4 -i lydspor.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 224k -ar 48000 -metadata title="Kirkereisen – Fra Frosta til Vera" -metadata comment="14 kirker. Tre kommuner. Ett stort eventyr.  reise.kirkepass.no" -movflags +faststart $hd
if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
& $ff -loglevel error -nostdin -n -i $hd -c:v libx264 -preset medium -threads 9 -profile:v high -level 3.1 -vf "scale=1280:720:flags=lanczos" -pix_fmt yuv420p -crf 21 -maxrate 3600k -bufsize 6200k -g 60 -c:a aac -b:a 160k -movflags +faststart $share
if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
foreach($movie in @($hd,$share)){
& $probe -v error -show_entries format=duration,size:stream=width,height,r_frame_rate,nb_frames,codec_name,sample_rate,channels,duration -of compact $movie
& $ff -loglevel error -nostdin -xerror -i $movie -f null -
if ($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
}
& $python -X utf8 verifiser.py
