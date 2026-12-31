// shadcn/ui new-york-v4/command · MIT, public/licenses/shadcn.txt
// Keep the registry's cmdk primitives and slot API. The site stylesheet supplies the theme.
import type { ComponentProps } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import './command.css';

export function Command(props: ComponentProps<typeof CommandPrimitive>) {
	return <CommandPrimitive data-slot="command" {...props} />;
}

export function CommandInput(props: ComponentProps<typeof CommandPrimitive.Input>) {
	return (
		<div data-slot="command-input-wrapper">
			<Search aria-hidden size={18} />
			<CommandPrimitive.Input data-slot="command-input" {...props} />
		</div>
	);
}

export function CommandList(props: ComponentProps<typeof CommandPrimitive.List>) {
	return <CommandPrimitive.List data-slot="command-list" {...props} />;
}

export function CommandEmpty(props: ComponentProps<typeof CommandPrimitive.Empty>) {
	return <CommandPrimitive.Empty data-slot="command-empty" {...props} />;
}

export function CommandGroup(props: ComponentProps<typeof CommandPrimitive.Group>) {
	return <CommandPrimitive.Group data-slot="command-group" {...props} />;
}

export function CommandItem(props: ComponentProps<typeof CommandPrimitive.Item>) {
	return <CommandPrimitive.Item data-slot="command-item" {...props} />;
}
