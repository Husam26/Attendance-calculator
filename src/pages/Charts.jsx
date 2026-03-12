import React from 'react';
import { useAttendance } from '../context/AttendanceContext';
import { SUBJECTS, THRESHOLD } from '../data/subjects';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    ReferenceLine,
    Cell,
    RadialBarChart,
    RadialBar,
    PolarAngleAxis,
    Legend,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="glass-card px-3 py-2 text-sm border-gray-700">
                <p className="font-semibold text-white">{label || payload[0]?.payload?.fullName}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color || p.fill }}>
                        {p.name}: {p.value}%
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

export default function Charts() {
    const { subjectChartData, weeklyTrend, overallStats, subjectStats } = useAttendance();

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Analytics</h1>
                <p className="text-gray-400 text-sm mt-1">Visual breakdown of your attendance data</p>
            </div>

            {/* Subject Bar Chart */}
            <div className="glass-card p-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-1">
                    Subject-wise Attendance
                </h2>
                <p className="text-xs text-gray-600 mb-4">Attendance percentage per subject. Dashed line at {THRESHOLD}% threshold.</p>
                <div className="h-52 sm:h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={subjectChartData} barSize={36} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                            <CartesianGrid vertical={false} stroke="#1f2937" />
                            <XAxis
                                dataKey="name"
                                tick={{ fill: '#6b7280', fontSize: 12, fontFamily: 'Inter' }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                domain={[0, 100]}
                                tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'Inter' }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(v) => `${v}%`}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                            <ReferenceLine
                                y={THRESHOLD}
                                stroke="#6b7280"
                                strokeDasharray="4 4"
                                label={{ value: `${THRESHOLD}%`, fill: '#6b7280', fontSize: 11, position: 'right' }}
                            />
                            <Bar dataKey="pct" name="Attendance" radius={[6, 6, 0, 0]}>
                                {subjectChartData.map((entry, index) => (
                                    <Cell key={index} fill={entry.fill} fillOpacity={0.85} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Subject legend */}
                <div className="flex flex-wrap gap-3 mt-4">
                    {SUBJECTS.map((sub) => (
                        <div key={sub.id} className="flex items-center gap-1.5">
                            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: sub.color }} />
                            <span className="text-xs text-gray-400">{sub.name}</span>
                            <span className="text-xs font-semibold" style={{ color: sub.color }}>
                                {subjectStats[sub.id].percentage}%
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Weekly Trend Line Chart */}
            <div className="glass-card p-6">
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-1">
                    Weekly Attendance Trend
                </h2>
                <p className="text-xs text-gray-600 mb-4">
                    {weeklyTrend.length > 0
                        ? `Showing last ${weeklyTrend.length} weeks of data`
                        : 'No data yet — attendance will appear as you track classes'}
                </p>
                {weeklyTrend.length > 0 ? (
                    <div className="h-44 sm:h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={weeklyTrend} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
                                <CartesianGrid vertical={false} stroke="#1f2937" />
                                <XAxis
                                    dataKey="week"
                                    tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'Inter' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    domain={[0, 100]}
                                    tick={{ fill: '#6b7280', fontSize: 11, fontFamily: 'Inter' }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(v) => `${v}%`}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <ReferenceLine
                                    y={THRESHOLD}
                                    stroke="#6b7280"
                                    strokeDasharray="4 4"
                                    label={{ value: `${THRESHOLD}%`, fill: '#6b7280', fontSize: 11, position: 'right' }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="pct"
                                    name="Attendance"
                                    stroke="#0ea5e9"
                                    strokeWidth={2.5}
                                    dot={{ fill: '#0ea5e9', strokeWidth: 0, r: 4 }}
                                    activeDot={{ r: 6, fill: '#38bdf8', strokeWidth: 0 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="h-56 flex items-center justify-center">
                        <div className="text-center">
                            <div className="text-4xl mb-3">📊</div>
                            <p className="text-gray-500 text-sm">Mark some attendance to see trends!</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Per-subject Radial overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {SUBJECTS.map((sub) => {
                    const pct = subjectStats[sub.id].percentage;
                    const data = [{ value: pct, fill: sub.color }];
                    return (
                        <div key={sub.id} className="glass-card p-4 flex flex-col items-center">
                            <h3 className="text-xs font-semibold text-gray-400 mb-2">{sub.icon} {sub.name}</h3>
                            <div className="w-28 h-28 relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadialBarChart
                                        cx="50%" cy="50%"
                                        innerRadius="68%" outerRadius="88%"
                                        data={data}
                                        startAngle={180} endAngle={-180}
                                    >
                                        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                                        <RadialBar
                                            background={{ fill: '#1f2937' }}
                                            dataKey="value"
                                            angleAxisId={0}
                                            cornerRadius={6}
                                        />
                                    </RadialBarChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-xl font-bold" style={{ color: sub.color }}>{pct}%</span>
                                </div>
                            </div>
                            <div className="mt-2 text-center">
                                {pct >= THRESHOLD ? (
                                    <span className="badge-safe">Safe</span>
                                ) : (
                                    <span className="badge-warning">Low</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
