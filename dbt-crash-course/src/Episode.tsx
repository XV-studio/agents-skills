import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {SegCtx, Segment, SegTiming} from './kit';
import {SCENES} from './scenes';
import {Hud} from './toon';

export type EpisodeData = {id: string; number: number; title: string; segments: Segment[]};
export type Timing = {duration: number; segments: SegTiming[]};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

function captionChunks(seg: SegTiming) {
	const out: {text: string; start: number; end: number}[] = [];
	for (const s of seg.sentences) {
		const parts: string[] = [];
		let cur = '';
		for (const w of s.text.split(' ')) {
			if ((cur + ' ' + w).length > 70 && cur) { parts.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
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
const pretty = (s: string) => s.replace(/\bD B T\b/g, 'DBT').replace(/\bB P D\b/g, 'BPD').replace(/\bA B C\b/g, 'ABC');

const SegmentView: React.FC<{seg: Segment; timing: SegTiming; dur: number; ep: EpisodeData}> = ({seg, timing, dur, ep}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const Scene = SCENES[seg.scene] ?? SCENES.icons;
	const fade = interpolate(frame, [0, 9, dur - 9, dur], [0, 1, 1, 0], clamp);
	const tAbs = timing.start + frame / fps;
	const cap = captionChunks(timing).find((c) => tAbs >= c.start && tAbs < c.end);
	const ctx = {seg, timing, dur};
	return (
		<AbsoluteFill style={{opacity: fade}}>
			<ThreeCanvas width={width} height={height} camera={{fov: 35, position: [0, 0.35, 10.4]}} gl={{antialias: true}} flat>
				<SegCtx.Provider value={ctx}>
					<Scene />
					<Hud caption={cap ? pretty(cap.text) : undefined} heading={seg.heading} mark={seg.scene === 'title' ? undefined : `DBT Crash Course · ${ep.number}/7`} />
				</SegCtx.Provider>
			</ThreeCanvas>
		</AbsoluteFill>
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
			<div style={{position: 'absolute', left: 0, bottom: 0, height: 5, width: `${(frame / durationInFrames) * 100}%`, background: '#2bb3a3'}} />
		</AbsoluteFill>
	);
};
