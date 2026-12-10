import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {FONT, SegCtx, Segment, SegTiming} from './kit';
import {SCENES} from './scenes';

export type EpisodeData = {id: string; number: number; title: string; segments: Segment[]};
export type Timing = {duration: number; segments: SegTiming[]};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

function captionChunks(seg: SegTiming) {
	const out: {text: string; start: number; end: number}[] = [];
	for (const s of seg.sentences) {
		const words = s.text.split(' ');
		const parts: string[] = [];
		let cur = '';
		for (const w of words) {
			if ((cur + ' ' + w).length > 78 && cur) { parts.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
		}
		if (cur) parts.push(cur);
		const total = parts.reduce((a, p) => a + p.length, 0);
		let t = s.start;
		parts.forEach((p, i) => {
			const d = ((s.end - s.start) * p.length) / total;
			out.push({text: p, start: t, end: i === parts.length - 1 ? s.end + 0.3 : t + d});
			t += d;
		});
	}
	return out;
}
const pretty = (s: string) => s.replace(/\bD B T\b/g, 'DBT').replace(/\bB P D\b/g, 'BPD');

const SegmentView: React.FC<{seg: Segment; timing: SegTiming; dur: number; ep: EpisodeData}> = ({seg, timing, dur, ep}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const Scene = SCENES[seg.scene] ?? SCENES.list;
	const fade = interpolate(frame, [0, 10, dur - 10, dur], [0, 1, 1, 0], clamp);
	const tAbs = timing.start + frame / fps;
	const cap = captionChunks(timing).find((c) => tAbs >= c.start && tAbs < c.end);
	const isTitle = seg.scene === 'title';
	const u = height / 1080;
	return (
		<SegCtx.Provider value={{seg, timing, dur}}>
			<AbsoluteFill style={{opacity: fade}}>
				<ThreeCanvas width={width} height={height} camera={{fov: 35, position: [0, 0.35, 10.4]}} gl={{antialias: true}} flat>
					<SegCtx.Provider value={{seg, timing, dur}}>
						<Scene />
					</SegCtx.Provider>
				</ThreeCanvas>
				{isTitle ? (
					<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', fontFamily: FONT, color: '#fff', textAlign: 'center', padding: 120 * u}}>
						<div style={{fontSize: 30 * u, letterSpacing: 4 * u, textTransform: 'uppercase', color: '#9fe3da', fontWeight: 600, opacity: interpolate(frame, [6, 22], [0, 1], clamp)}}>{seg.props.kicker}</div>
						<div style={{fontSize: 104 * u, fontWeight: 800, lineHeight: 1.08, margin: `${28 * u}px 0`, textShadow: '0 6px 40px rgba(0,0,0,.55)', opacity: interpolate(frame, [14, 34], [0, 1], clamp), transform: `translateY(${interpolate(frame, [14, 34], [30, 0], clamp)}px)`}}>{seg.props.title}</div>
						<div style={{fontSize: 38 * u, color: '#dfe5ff', maxWidth: 1300 * u, lineHeight: 1.3, opacity: interpolate(frame, [30, 50], [0, 1], clamp)}}>{seg.props.subtitle}</div>
					</AbsoluteFill>
				) : null}
				{seg.heading ? (
					<div style={{position: 'absolute', top: 44 * u, left: 60 * u, fontFamily: FONT, color: '#fff', fontSize: 46 * u, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 18 * u, opacity: interpolate(frame, [4, 18], [0, 1], clamp)}}>
						<div style={{width: 12 * u, height: 50 * u, borderRadius: 6 * u, background: '#2bb3a3'}} />
						{seg.heading}
					</div>
				) : null}
				{!isTitle ? <div style={{position: 'absolute', top: 54 * u, right: 60 * u, fontFamily: FONT, color: '#8f99cf', fontSize: 24 * u, fontWeight: 600}}>DBT Crash Course · {ep.number}/7</div> : null}
			</AbsoluteFill>
			{cap ? (
				<div style={{position: 'absolute', bottom: 46 * u, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
					<div style={{fontFamily: FONT, fontSize: 36 * u, fontWeight: 500, color: '#fff', background: 'rgba(10,13,32,.72)', padding: `${12 * u}px ${28 * u}px`, borderRadius: 14 * u, maxWidth: '86%', textAlign: 'center'}}>{pretty(cap.text)}</div>
				</div>
			) : null}
		</SegCtx.Provider>
	);
};

export const Episode: React.FC<{ep: EpisodeData; timing: Timing}> = ({ep, timing}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #2c3570 0%, #171c3d 55%, #0d1026 100%)'}}>
			<Audio src={staticFile(`audio/${ep.id}.wav`)} />
			{ep.segments.map((seg, i) => {
				const tm = timing.segments[i];
				const from = Math.round(tm.start * fps);
				const dur = Math.round(tm.end * fps) - from;
				return (
					<Sequence key={i} from={from} durationInFrames={dur} premountFor={0}>
						<SegmentView seg={seg} timing={tm} dur={dur} ep={ep} />
					</Sequence>
				);
			})}
			<div style={{position: 'absolute', left: 0, bottom: 0, height: 6, width: `${(frame / durationInFrames) * 100}%`, background: '#2bb3a3'}} />
		</AbsoluteFill>
	);
};
