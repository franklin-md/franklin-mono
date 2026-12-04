import { PromptAgentControl } from '@franklin/react';

import { PromptStopButton } from './prompt-stop-button.js';
import { PromptSubmitButton } from './prompt-submit-button.js';

export function SharedPromptAgentControl() {
	return (
		<PromptAgentControl
			send={<PromptSubmitButton />}
			cancel={<PromptStopButton />}
		/>
	);
}
