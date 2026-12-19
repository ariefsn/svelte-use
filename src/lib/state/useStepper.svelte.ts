/** Options for `useStepper`. */
export interface UseStepperOptions<TStep extends string> {
	/** Step to start on. Defaults to the first. */
	initial?: TStep;
}

/** Return value of `useStepper`. */
export interface UseStepperReturn<TStep extends string> {
	/** The current step. */
	current: () => TStep;
	/** Index of the current step, 0-based. */
	index: () => number;
	/** Whether the current step is the first. */
	isFirst: () => boolean;
	/** Whether the current step is the last. */
	isLast: () => boolean;
	/** Goes to the next step, if there is one. */
	next: () => void;
	/** Goes to the previous step, if there is one. */
	prev: () => void;
	/** Goes to a step by name. An unknown name is ignored. */
	goTo: (step: TStep) => void;
	/** Whether the current step comes before `step`. */
	isBefore: (step: TStep) => boolean;
	/** Whether the current step comes after `step`, meaning `step` is already behind. */
	isAfter: (step: TStep) => boolean;
}

/** Moves through a fixed list of named steps, such as a wizard. Stops at both ends. */
export function useStepper<const TSteps extends readonly string[]>(
	steps: TSteps,
	options: UseStepperOptions<TSteps[number]> = {}
): UseStepperReturn<TSteps[number]> {
	const { initial } = options;

	let index = $state(initial === undefined ? 0 : Math.max(0, steps.indexOf(initial)));

	function isBefore(step: TSteps[number]): boolean {
		const other = steps.indexOf(step);
		return other !== -1 && index < other;
	}

	function isAfter(step: TSteps[number]): boolean {
		const other = steps.indexOf(step);
		return other !== -1 && index > other;
	}

	return {
		current: () => steps[index],
		index: () => index,
		isFirst: () => index === 0,
		isLast: () => index >= steps.length - 1,
		next: () => {
			if (index < steps.length - 1) index += 1;
		},
		prev: () => {
			if (index > 0) index -= 1;
		},
		goTo: (step) => {
			const next = steps.indexOf(step);
			if (next !== -1) index = next;
		},
		isBefore,
		isAfter
	};
}
