<script lang="ts">
	import { useStepper } from '$lib/state/useStepper.svelte.js';

	const steps = ['cart', 'address', 'payment', 'done'] as const;
	const stepper = useStepper(steps);
</script>

<div class="demo-wrap">
	<div class="actions">
		{#each steps as step (step)}
			<button
				onclick={() => stepper.goTo(step)}
				aria-current={stepper.current() === step ? 'step' : undefined}
			>
				{stepper.isAfter(step) ? '✓' : ''}
				{step}
			</button>
		{/each}
	</div>
	<div class="row">
		<span class="label">current</span>
		<span class="value accent">{stepper.current()}</span>
	</div>
	<div class="actions">
		<button onclick={stepper.prev} disabled={stepper.isFirst()}>Back</button>
		<button onclick={stepper.next} disabled={stepper.isLast()}>Next</button>
	</div>
</div>
