import { useOnline } from './sensors/useOnline.svelte.js';

/** Connection quality as estimated by the browser. */
export type NetworkEffectiveType = 'slow-2g' | '2g' | '3g' | '4g';

/** The parts of `navigator.connection` this reads. TypeScript's DOM types do not include it. */
interface NetworkConnection extends EventTarget {
	readonly effectiveType?: NetworkEffectiveType;
	readonly downlink?: number;
	readonly rtt?: number;
	readonly saveData?: boolean;
}

/** Return value of `useNetwork`. Everything but `online` is `undefined` where unsupported. */
export interface UseNetworkReturn {
	/** Getter returning `true` when the browser reports an active network connection. */
	online: () => boolean;
	/** Estimated connection quality. */
	effectiveType: () => NetworkEffectiveType | undefined;
	/** Estimated bandwidth in megabits per second. */
	downlink: () => number | undefined;
	/** Estimated round-trip time in milliseconds. */
	rtt: () => number | undefined;
	/** Whether the user asked the browser to use less data. */
	saveData: () => boolean | undefined;
}

function getConnection(): NetworkConnection | undefined {
	if (typeof window === 'undefined') return undefined;
	return (navigator as Navigator & { connection?: NetworkConnection }).connection;
}

/** Reactive network status: online/offline, plus connection quality where the browser reports it. */
export function useNetwork(): UseNetworkReturn {
	const online = useOnline();

	function snapshot() {
		const connection = getConnection();
		return {
			effectiveType: connection?.effectiveType,
			downlink: connection?.downlink,
			rtt: connection?.rtt,
			saveData: connection?.saveData
		};
	}

	let info = $state.raw(snapshot());

	$effect(() => {
		const connection = getConnection();
		if (!connection) return;

		function update(): void {
			info = snapshot();
		}

		connection.addEventListener('change', update);
		return () => connection.removeEventListener('change', update);
	});

	return {
		online,
		effectiveType: () => info.effectiveType,
		downlink: () => info.downlink,
		rtt: () => info.rtt,
		saveData: () => info.saveData
	};
}
