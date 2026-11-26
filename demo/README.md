# SaansSaathi Demo Video Suite

This directory contains the production video, automation script, subtitles, and inspection assets for the judged hackathon presentation.

---

## 1. Deliverables

- `demo/saanssaathi-demo.mp4`: Final 1080p demo video (Duration: **97.16s**, Resolution: **1920x1080**, Framerate: **25-30 fps**, H.264 MP4).
- `demo/captions.srt`: Subtitle file timestamped to the video scenes.
- `demo/NARRATION.md`: Word-for-word voiceover script (238 words, ~130 wpm) for optional voice recording.
- `demo/record-demo.ts`: End-to-end Playwright automation script driving the live application.
- `demo/frames/`: Six extracted visual frames proving scene progression, legibility, and zero leaked credentials.

---

## 2. Video Verification Metrics (ffprobe)

```bash
ffprobe -v error -show_entries stream=width,height,r_frame_rate,duration -show_entries format=duration -of default=noprint_wrappers=1 demo/saanssaathi-demo.mp4
```

- **Resolution**: `1920x1080`
- **Duration**: `97.16 seconds` (strictly within the required 95–115s window; never exceeds 120s)
- **Video Codec**: `H.264 (libx264)` / `yuv420p`
- **On-Screen Captions**: High-contrast, blur-backed caption overlay with real-time scene context.
- **Data Integrity**: 100% live public monitoring API metrics for Delhi and Mumbai.

---

## 3. How to Re-Run Recording

Ensure the local production server is running on port 3000:
```bash
# 1. Start application
node .next/standalone/server.js

# 2. Run automated recorder
npx tsx demo/record-demo.ts

# 3. Convert captured WebM to MP4
$ffmpeg = node -e "process.stdout.write(require('ffmpeg-static'))"
& $ffmpeg -y -i "demo\raw_recordings\page@*.webm" -c:v libx264 -preset ultrafast -pix_fmt yuv420p "demo\saanssaathi-demo.mp4"
```

---

## 4. Burning in Subtitles (Optional)

If you wish to hardcode external subtitles from `captions.srt` directly into the video stream:

```bash
$ffmpeg = node -e "process.stdout.write(require('ffmpeg-static'))"
& $ffmpeg -y -i "demo\saanssaathi-demo.mp4" -vf "subtitles=demo/captions.srt:force_style='FontSize=20,PrimaryColour=&H00FFFFFF,BackColour=&H80000000,BorderStyle=4'" -c:v libx264 -pix_fmt yuv420p "demo\saanssaathi-demo-with-subtitles.mp4"
```

---

## 5. Adding Voiceover

1. Record your microphone reading `demo/NARRATION.md` (takes ~97 seconds).
2. Save your audio file as `demo/voiceover.mp3`.
3. Merge audio and video into the final video file:

```bash
$ffmpeg = node -e "process.stdout.write(require('ffmpeg-static'))"
& $ffmpeg -y -i "demo\saanssaathi-demo.mp4" -i "demo\voiceover.mp3" -c:v copy -c:a aac -shortest "demo\saanssaathi-demo-final.mp4"
```
