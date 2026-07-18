import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS } from '../data/subjects';
import { toDateKey, getSubjectsForDay } from '../utils/attendanceUtils';
import { playSwipeRight, playSwipeLeft } from '../utils/audioSynth';

export default function SwipeCards() {
    const { today, attendance, markSubject } = useAttendance();
    const [cards, setCards] = useState([]);
    const [dateKey, setDateKey] = useState('');

    useEffect(() => {
        const key = toDateKey(today);
        setDateKey(key);
        
        // Find subjects for today
        const subjectsTodayIds = getSubjectsForDay(today);
        const todayAttendance = attendance[key] || {};
        
        // Only show cards for subjects that haven't been marked yet
        const unmarked = subjectsTodayIds.filter(id => todayAttendance[id] === undefined);
        
        // Map to full subject objects
        const unmarkedSubjects = unmarked.map(id => SUBJECTS.find(s => s.id === id)).reverse(); // reverse for stacking order
        
        setCards(unmarkedSubjects);
    }, [today, attendance]);

    const handleSwipe = (subjectId, direction) => {
        const attended = direction === 'right';
        if (attended) {
            playSwipeRight();
        } else {
            playSwipeLeft();
        }
        markSubject(dateKey, subjectId, attended);
    };

    if (cards.length === 0) {
        return (
            <div className="glass-card p-6 flex flex-col items-center justify-center min-h-[250px] bg-gradient-to-br from-emerald-500/10 to-transparent border-emerald-500/20">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center text-3xl mb-3 border border-emerald-500/30">
                    🎉
                </div>
                <h3 className="text-emerald-400 font-bold text-lg">All Caught Up!</h3>
                <p className="text-gray-400 text-sm mt-1 text-center">You've marked all your classes for today.</p>
            </div>
        );
    }

    return (
        <div className="glass-card p-6 min-h-[300px] flex flex-col relative overflow-hidden">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-1 z-10">Today's Classes</h2>
            <p className="text-xs text-gray-500 mb-6 z-10">Swipe Right for Attended, Left for Bunked</p>
            
            <div className="flex-1 relative flex items-center justify-center mt-4">
                <AnimatePresence>
                    {cards.map((subject, index) => {
                        const isTop = index === cards.length - 1;
                        return (
                            <SwipeCard
                                key={subject.id}
                                subject={subject}
                                isTop={isTop}
                                onSwipe={(dir) => handleSwipe(subject.id, dir)}
                                index={cards.length - 1 - index} // 0 is top
                            />
                        );
                    })}
                </AnimatePresence>
            </div>
        </div>
    );
}

function SwipeCard({ subject, isTop, onSwipe, index }) {
    const x = useMotionValue(0);
    // Transform x value to rotation
    const rotate = useTransform(x, [-200, 200], [-15, 15]);
    // Opacity fades out slightly as you drag
    const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

    // Color indicators for swiping
    const background = useTransform(
        x,
        [-100, 0, 100],
        ['rgba(239, 68, 68, 0.15)', 'rgba(15, 23, 42, 0.9)', 'rgba(16, 185, 129, 0.15)']
    );
    const borderColor = useTransform(
        x,
        [-100, 0, 100],
        ['rgba(239, 68, 68, 0.5)', 'rgba(51, 65, 85, 0.5)', 'rgba(16, 185, 129, 0.5)']
    );
    
    // Dynamic glowing shadow based on drag position
    const glowColor = useTransform(
        x,
        [-100, 0, 100],
        ['rgba(239, 68, 68, 0.4)', 'rgba(0, 0, 0, 0.5)', 'rgba(16, 185, 129, 0.4)']
    );
    const dynamicShadow = useTransform(
        glowColor,
        (color) => `0 20px 40px -10px ${color}, inset 0 1px 1px rgba(255, 255, 255, 0.05)`
    );

    const handleDragEnd = (event, info) => {
        const threshold = 100;
        if (info.offset.x > threshold) {
            onSwipe('right');
        } else if (info.offset.x < -threshold) {
            onSwipe('left');
        }
    };

    return (
        <motion.div
            className="absolute w-full max-w-[280px] rounded-2xl border p-6 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing backdrop-blur-md shadow-2xl"
            style={{
                x: isTop ? x : 0,
                rotate: isTop ? rotate : 0,
                opacity: isTop ? opacity : 1,
                background: isTop ? background : 'rgba(15, 23, 42, 0.9)',
                borderColor: isTop ? borderColor : 'rgba(51, 65, 85, 0.5)',
                zIndex: isTop ? 10 : 0,
                scale: 1 - index * 0.05,
                top: index * 10,
                boxShadow: isTop ? dynamicShadow : 'none',
            }}
            drag={isTop ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.8}
            onDragEnd={handleDragEnd}
            initial={{ scale: 0.8, opacity: 0, y: 50 }}
            animate={{ scale: 1 - index * 0.05, opacity: 1, y: 0 }}
            exit={{ x: x.get() > 0 ? 300 : -300, opacity: 0, transition: { duration: 0.2 } }}
            whileTap={{ scale: 1.05 }}
        >
            {/* Swipe Indicators */}
            {isTop && (
                <>
                    <motion.div
                        className="absolute top-4 right-4 border-2 border-emerald-500 text-emerald-500 font-bold uppercase px-2 py-1 rounded-lg text-sm rotate-12"
                        style={{ opacity: useTransform(x, [0, 50], [0, 1]) }}
                    >
                        Attended
                    </motion.div>
                    <motion.div
                        className="absolute top-4 left-4 border-2 border-red-500 text-red-500 font-bold uppercase px-2 py-1 rounded-lg text-sm -rotate-12"
                        style={{ opacity: useTransform(x, [0, -50], [0, 1]) }}
                    >
                        Bunked
                    </motion.div>
                </>
            )}

            <div 
                className="w-20 h-20 rounded-full flex items-center justify-center text-4xl mb-4 border-4"
                style={{ 
                    backgroundColor: subject.bgColor, 
                    borderColor: subject.color 
                }}
            >
                {subject.icon}
            </div>
            
            <h3 className="text-xl font-bold text-white text-center">{subject.name}</h3>
            
            <div className="mt-6 flex justify-between w-full text-xs text-gray-500 font-medium">
                <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    Swipe Left
                </span>
                <span className="flex items-center gap-1">
                    Swipe Right
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                </span>
            </div>
        </motion.div>
    );
}
