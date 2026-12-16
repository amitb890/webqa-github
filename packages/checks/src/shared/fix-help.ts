// Shared parts of the "How to fix this" windows: the video. Pure data, so it runs on the server and in the browser.
import type { FixVideo } from './advice-types.ts';

/**
 * The video at the end of every "How to fix this" window.
 * TODO (Amit): a SAMPLE for now (Google Search Central, "How much time should I spend on meta tags, and which ones
 * matter?"). Replace `youtubeId` and `title` with Webqa's own video; a check can also pass its own video.
 */
export const FIX_VIDEO: FixVideo = { youtubeId: 'RBTBEfd7z_Y', title: 'Meta tags: which ones matter (sample video)' };
