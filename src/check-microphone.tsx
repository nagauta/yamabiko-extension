import { Detail, ActionPanel, Action, showToast, Toast, environment, Icon, Color } from "@raycast/api";
import { useState, useEffect, useRef, useCallback } from "react";
import { spawn, ChildProcess } from "child_process";
import path from "path";
import readline from "readline";

export default function Command() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [delayMs, setDelayMs] = useState("300");
  const [audioLevel, setAudioLevel] = useState(0);
  const processRef = useRef<ChildProcess | null>(null);

  const scriptPath = path.join(environment.assetsPath, "yamabiko.swift");

  useEffect(() => {
    return () => {
      stopYamabiko();
    };
  }, []);

  useEffect(() => {
    if (isPlaying) {
      stopYamabiko();
      startYamabiko();
    }
  }, [delayMs]);

  const startYamabiko = async () => {
    if (processRef.current) return; // 二重起動防止

    try {
      const delay = parseInt(delayMs);
      if (isNaN(delay) || delay < 0) return;

      const child = spawn("swift", [scriptPath, delayMs]);

      if (child.stdout) {
        const rl = readline.createInterface({ input: child.stdout });
        rl.on("line", (line) => {
          if (line.startsWith("LEVEL:")) {
            const level = parseFloat(line.split(":")[1]);
            if (!isNaN(level)) {
              setAudioLevel(level);
            }
          }
        });
      }

      // エラー出力を監視してToastに表示
      if (child.stderr) {
        child.stderr.on("data", (data: Buffer) => {
          const msg = data.toString().trim();
          console.error(`[Yamabiko Error] ${msg}`);
          // "Error"を含むメッセージだけToastに出す（情報のログなどは無視）
          if (msg.includes("Error")) {
            showToast({ style: Toast.Style.Failure, title: "Audio Engine Error", message: msg });
          }
        });
      }

      child.on("error", (err: Error) => {
        showToast({ style: Toast.Style.Failure, title: "Process Error", message: err.message });
        setIsPlaying(false);
        processRef.current = null;
      });

      child.on("exit", (code) => {
        console.log(`Yamabiko process exited with code ${code}`);
        if (code !== null && code !== 0 && code !== 15) { // 15=SIGTERM
             showToast({ style: Toast.Style.Failure, title: "Stopped unexpectedly", message: `Exit code: ${code}` });
        }
        
        if (processRef.current) {
          setIsPlaying(false);
          processRef.current = null;
          setAudioLevel(0);
        }
      });

      processRef.current = child;
      setIsPlaying(true);
      showToast({ style: Toast.Style.Success, title: "Yamabiko Started" });

    } catch (error) {
      showToast({ style: Toast.Style.Failure, title: "Launch Error", message: String(error) });
    }
  };

  const stopYamabiko = () => {
    if (processRef.current) {
      processRef.current.kill();
      processRef.current = null;
    }
    setIsPlaying(false);
    setAudioLevel(0);
  };

  const toggleYamabiko = () => {
    if (isPlaying) {
      stopYamabiko();
      showToast({ title: "Stopped" });
    } else {
      startYamabiko();
    }
  };

  // SVG生成ロジック
  const generateSvg = useCallback(() => {
    const bgDark = "#000000"; 
    const primaryBlue = "#5b6bf9";
    const textGray = "#71717a";
    const textLight = "#e4e4e7";
    const activeGreen = "#10b981";
    
    const level = isPlaying ? audioLevel : 0;
    
    const baseScale = 1.0;
    const dynamicScale = level * 0.4;
    const pulseScale = baseScale + dynamicScale;
    const glowOpacity = isPlaying ? 0.2 + level * 0.6 : 0;

    const dots = [];
    const dotCount = 60;
    const centerX = 400;
    const centerY = 280;
    const spacing = 6;
    
    for (let i = 0; i < dotCount; i++) {
      let height = 4;
      let opacity = 0.15;
      let color = "#27272a";

      if (isPlaying) {
        const distFromCenter = Math.abs(i - dotCount / 2) / (dotCount / 2);
        const sensitivity = 1.0 - Math.pow(distFromCenter, 2);
        const randomSeed = Math.sin(i * 12.34);
        const waveHeight = (level * 60) * sensitivity * (0.8 + randomSeed * 0.2);
        
        height = 4 + Math.max(0, waveHeight);
        
        if (height > 6) {
            opacity = 0.6 + (level * 0.4);
            color = primaryBlue;
        } else {
            opacity = 0.2 + (level * 0.1);
        }
      }
      
      const x = centerX + (i - dotCount / 2) * spacing;
      
      dots.push(
        `<rect x="${x}" y="${centerY - height / 2}" width="3" height="${height}" rx="1.5" fill="${color}" opacity="${opacity}" />`
      );
    }

    const cssStyles = `
      <style>
        .pulse-circle {
          transform-origin: center;
          animation: pulse 2s infinite ease-in-out;
        }
        .ripple-ring {
          transform-origin: center;
          animation: ripple 2s infinite linear;
          opacity: 0;
        }
        @keyframes pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        @keyframes ripple {
          0% { transform: scale(1); opacity: 0.5; stroke-width: 2px; }
          100% { transform: scale(2.5); opacity: 0; stroke-width: 0px; }
        }
      </style>
    `;

    const svgContent = `
    <svg width="800" height="450" viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="30" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#080808"/>
            <stop offset="100%" stop-color="#000000"/>
        </linearGradient>
      </defs>
      
      ${cssStyles}

      <!-- Background -->
      <rect width="800" height="450" fill="url(#bgGradient)" rx="12" />
      
      <!-- Header -->
      <circle cx="40" cy="40" r="4" fill="${isPlaying ? activeGreen : '#3f3f46'}" />
      <text x="54" y="44" font-family="monospace" font-size="12" fill="${textGray}" letter-spacing="2">SIGNAL MONITOR</text>

      <!-- Center Circle Group -->
      <g transform="translate(400, 200)">
        ${isPlaying ? `<circle cx="0" cy="0" r="80" fill="${primaryBlue}" opacity="${glowOpacity}" filter="url(#glow)" />` : ''}
        ${isPlaying ? `<circle class="ripple-ring" cx="0" cy="0" r="50" fill="none" stroke="${primaryBlue}" />` : ''}
        ${isPlaying ? `<circle class="ripple-ring" cx="0" cy="0" r="50" fill="none" stroke="${primaryBlue}" style="animation-delay: 1s;" />` : ''}
        
        <circle cx="0" cy="0" r="${50 * pulseScale}" fill="#050505" stroke="${isPlaying ? primaryBlue : '#27272a'}" stroke-width="${isPlaying ? 2 : 1}" />
        
        <g transform="translate(-12, -12) scale(1)">
          ${isPlaying 
            ? `<path d="M12 2C9.24 2 7 4.24 7 7V13C7 15.76 9.24 18 12 18C14.76 18 17 15.76 17 13V7C17 4.24 14.76 2 12 2ZM12 16C10.34 16 9 14.66 9 13V7C9 5.34 10.34 4 12 4C13.66 4 15 5.34 15 7V13C15 14.66 13.66 16 12 16Z" fill="${primaryBlue}"/>
               <path d="M5 13H3C3 17.42 6.22 21.09 10.5 21.84V25H13.5V21.84C17.78 21.09 21 17.42 21 13H19C19 16.87 15.87 20 12 20C8.13 20 5 16.87 5 13Z" fill="${primaryBlue}"/>`
            : `<path d="M12 4C13.66 4 15 5.34 15 7V13C15 13.4 14.94 13.78 14.82 14.14L16.42 15.74C16.78 14.92 17 14 17 13V7C17 4.24 14.76 2 12 2C10.68 2 9.48 2.51 8.58 3.34L10.12 4.88C10.64 4.33 11.28 4 12 4ZM19 13H21C21 15.06 20.29 16.96 19.1 18.5L17.58 16.98C18.45 15.86 19 14.49 19 13ZM3.41 1.86L2 3.27L6.2 7.47C6.07 7.74 6 8.01 6 8.3V13C6 16.31 8.69 19 12 19C12.29 19 12.56 18.93 12.83 18.8L16.73 22.7L18.14 21.29L3.41 1.86ZM8 8.3L12.7 13H12.72L13.88 14.18C13.33 14.7 12.7 15 12 15C10.34 15 9 13.66 9 12V10.27L8 9.27V8.3Z" fill="${textGray}"/>`
          }
        </g>
      </g>

      ${dots.join('')}

      <g transform="translate(400, 380)">
        <rect x="-150" y="-16" width="300" height="32" rx="16" fill="#18181b" stroke="#27272a" stroke-width="1" />
        <text x="-130" y="4" font-family="sans-serif" font-size="10" fill="${textLight}" text-anchor="start">Current Microphone</text>
        <line x1="10" y1="-6" x2="10" y2="6" stroke="#27272a" />
        <text x="30" y="4" font-family="monospace" font-size="10" fill="${textGray}" text-anchor="start">48kHz</text>
        <text x="70" y="4" font-family="monospace" font-size="10" fill="${textGray}" text-anchor="start">1ch</text>
        <text x="100" y="4" font-family="monospace" font-size="10" fill="${isPlaying ? activeGreen : textGray}" font-weight="bold" text-anchor="start">
          ${isPlaying ? 'ACTIVE' : 'STANDBY'}
        </text>
      </g>
      
      <text x="750" y="40" font-family="monospace" font-size="12" fill="${textGray}" text-anchor="end">${delayMs}ms</text>
    </svg>
    `;

    return `data:image/svg+xml;base64,${Buffer.from(svgContent).toString('base64')}`;
  }, [isPlaying, audioLevel, delayMs]);

  const markdown = `
![Visualizer](${generateSvg()})
`;

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action
            title={isPlaying ? "Stop" : "Start"}
            onAction={toggleYamabiko}
            icon={isPlaying ? Icon.Stop : Icon.Play}
          />
          <ActionPanel.Section title="Delay Settings">
            {["100", "300", "500", "1000"].map((ms) => (
              <Action
                key={ms}
                title={`Set Delay: ${ms}ms`}
                onAction={() => setDelayMs(ms)}
                icon={delayMs === ms ? Icon.CheckCircle : Icon.Circle}
              />
            ))}
          </ActionPanel.Section>
        </ActionPanel>
      }
    />
  );
}
