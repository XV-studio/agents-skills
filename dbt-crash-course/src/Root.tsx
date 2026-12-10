import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';

declare const require: any;
const eps = require.context('../episodes', false, /\.json$/);
const tms = require.context('./timing', false, /\.json$/);
export const FPS = 24;

export const Root: React.FC = () => (
	<>
		{eps.keys().filter((k: string) => tms.keys().includes(k)).map((k: string) => {
			const ep = eps(k), timing = tms(k);
			return <Composition key={ep.id} id={ep.id} component={Episode as any} width={1920} height={1080} fps={FPS}
				durationInFrames={Math.ceil(timing.duration * FPS) + FPS} defaultProps={{ep, timing}} />;
		})}
	</>
);
