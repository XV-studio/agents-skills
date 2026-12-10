import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';

declare const require: any;
const eps = require.context('../episodes', false, /\.json$/);
const tms = require.context('./timing', false, /\.json$/);
const vis = require.context('../visuals', false, /\.json$/);
export const FPS = 30;

export const Root: React.FC = () => (
	<>
		{eps.keys().filter((k: string) => tms.keys().includes(k)).map((k: string) => {
			const base = eps(k), timing = tms(k);
			const v = vis.keys().includes(k) ? vis(k) : null;
			// visuals/<ep>.json overrides scene/props/heading per segment; narration text stays in episodes/
			const ep = {...base, segments: base.segments.map((s: any, i: number) => (v && v[i] ? {...s, ...v[i], text: s.text} : s))};
			return <Composition key={ep.id} id={ep.id} component={Episode as any} width={1280} height={720} fps={FPS}
				durationInFrames={Math.ceil(timing.duration * FPS) + FPS} defaultProps={{ep, timing}} />;
		})}
	</>
);
