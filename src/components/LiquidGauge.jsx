import React, { useEffect, useState } from 'react';
import { THRESHOLD } from '../data/subjects';

export default function LiquidGauge({ percentage }) {
    const [waveOffset, setWaveOffset] = useState(0);

    // Continuous wave animation loop
    useEffect(() => {
        let frameId;
        const animate = () => {
            setWaveOffset((prev) => (prev + 0.05) % (Math.PI * 2));
            frameId = requestAnimationFrame(animate);
        };
        animate();
        return () => cancelAnimationFrame(frameId);
    }, []);

    const isSafe = percentage >= THRESHOLD;
    const isCritical = percentage < 50;

    // Determine colors
    const color = isSafe ? '#10b981' : isCritical ? '#ef4444' : '#f59e0b';
    const fillGradientId = `liquid-grad-${percentage}`;
    const glowShadow = isSafe 
        ? 'rgba(16, 185, 129, 0.3)' 
        : isCritical 
            ? 'rgba(239, 68, 68, 0.3)' 
            : 'rgba(245, 158, 11, 0.3)';

    // Liquid height calculation (SVG viewbox is 0 to 100, 100 is empty, 0 is full)
    // 0% percentage => height y=92
    // 100% percentage => height y=8
    const liquidY = 92 - (percentage / 100) * 84;

    // Build the wave path
    const amplitude = 4; // wave height
    const frequency = 0.08; // wave frequency
    let wavePoints = [];
    for (let x = 0; x <= 100; x += 2) {
        // Compute wave pattern
        const y = liquidY + Math.sin(x * frequency + waveOffset) * amplitude;
        wavePoints.push(`${x},${y}`);
    }

    const wavePath = `M0,100 L0,${liquidY} ${wavePoints.map(p => `L${p}`).join(' ')} L100,100 Z`;

    return (
        <div className="relative flex flex-col items-center justify-center">
            <div 
                className="w-48 h-48 rounded-full relative flex items-center justify-center p-1.5 transition-all duration-500"
                style={{
                    background: `linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03))`,
                    border: `1px solid rgba(255, 255, 255, 0.1)`,
                    boxShadow: `0 20px 40px -15px ${glowShadow}, inset 0 0 20px rgba(255, 255, 255, 0.05)`
                }}
            >
                {/* Circular Glass Container */}
                <div className="w-full h-full rounded-full overflow-hidden relative bg-gray-950/70 border-4 border-gray-900">
                    <svg viewBox="0 0 100 100" className="w-full h-full absolute inset-0">
                        <defs>
                            <linearGradient id={fillGradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor={color} stopOpacity="0.8" />
                                <stop offset="100%" stopColor={color} stopOpacity="0.3" />
                            </linearGradient>
                        </defs>

                        {/* Back wave */}
                        <path
                            d={wavePath}
                            fill={color}
                            opacity="0.35"
                            style={{
                                transform: 'scaleX(1.1) translateX(-5%)',
                                transformOrigin: 'center'
                            }}
                        />

                        {/* Front wave */}
                        <path
                            d={wavePath}
                            fill={`url(#${fillGradientId})`}
                            style={{
                                filter: `drop-shadow(0 -2px 6px ${color})`
                            }}
                        />
                    </svg>

                    {/* Percentage Display */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 select-none">
                        <span 
                            className="text-4xl font-black tracking-tighter transition-all duration-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
                            style={{ color: '#ffffff' }}
                        >
                            {percentage}%
                        </span>
                        <span className="text-[10px] uppercase font-bold tracking-widest text-gray-400 mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                            Overall Attendance
                        </span>
                    </div>

                    {/* Highlights for glass look */}
                    <div className="absolute top-2 left-6 w-12 h-3 bg-white/10 rounded-full rotate-[-15deg] blur-[0.5px]" />
                    <div className="absolute bottom-2 right-6 w-6 h-1.5 bg-white/5 rounded-full rotate-[15deg] blur-[0.5px]" />
                </div>
            </div>
        </div>
    );
}
