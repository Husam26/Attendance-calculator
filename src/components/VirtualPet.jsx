import React from 'react';
import { motion } from 'framer-motion';
import { THRESHOLD } from '../data/subjects';

export default function VirtualPet({ percentage }) {
    let petEmoji = '😎';
    let petColor = 'text-emerald-400';
    let bgColor = 'bg-emerald-400/10';
    let borderColor = 'border-emerald-400/30';
    let shadowColor = 'rgba(16, 185, 129, 0.4)';
    let message = "I'm feeling great!";
    let animationVariant = 'happy';

    if (percentage >= THRESHOLD) {
        petEmoji = '😎';
        petColor = 'text-emerald-400';
        bgColor = 'bg-emerald-400/10';
        borderColor = 'border-emerald-400/30';
        shadowColor = 'rgba(16, 185, 129, 0.4)';
        message = "Safe zone! We're chilling.";
        animationVariant = 'happy';
    } else if (percentage >= 50) {
        petEmoji = '🤔';
        petColor = 'text-amber-400';
        bgColor = 'bg-amber-400/10';
        borderColor = 'border-amber-400/30';
        shadowColor = 'rgba(245, 158, 11, 0.4)';
        message = "Hmm... let's not bunk more.";
        animationVariant = 'warning';
    } else {
        petEmoji = '🤒';
        petColor = 'text-red-400';
        bgColor = 'bg-red-400/10';
        borderColor = 'border-red-400/30';
        shadowColor = 'rgba(239, 68, 68, 0.4)';
        message = "Oh no, I'm sick! Go to class!";
        animationVariant = 'critical';
    }

    const variants = {
        happy: {
            y: [0, -15, 0],
            rotate: [0, -5, 5, 0],
            transition: {
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut'
            }
        },
        warning: {
            x: [0, -5, 5, -5, 5, 0],
            transition: {
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut'
            }
        },
        critical: {
            scale: [1, 0.9, 1],
            opacity: [1, 0.7, 1],
            transition: {
                duration: 1.5,
                repeat: Infinity,
                ease: 'easeInOut'
            }
        }
    };

    return (
        <div className={`relative flex flex-col items-center justify-center p-6 rounded-2xl border backdrop-blur-md transition-all duration-500 w-full h-full min-h-[220px] ${bgColor} ${borderColor}`} style={{ boxShadow: `inset 0 0 40px -10px ${shadowColor}` }}>
            <motion.div
                animate={animationVariant}
                variants={variants}
                className="text-7xl mb-4"
                style={{ filter: `drop-shadow(0 10px 15px ${shadowColor})` }}
            >
                {petEmoji}
            </motion.div>
            
            <div className="bg-gray-950/60 px-4 py-2 rounded-full border border-gray-800 backdrop-blur-xl">
                <p className={`text-sm font-semibold tracking-wide ${petColor}`}>
                    {message}
                </p>
            </div>
            
            <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-gray-900/80 px-2 py-1 rounded-md border border-gray-700/50">
                <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Health</span>
                <span className={`text-xs font-bold ${petColor}`}>{percentage}%</span>
            </div>
        </div>
    );
}
