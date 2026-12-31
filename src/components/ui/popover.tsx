// shadcn/ui new-york-v4/popover · MIT, public/licenses/shadcn.txt
import type { ComponentProps } from 'react';
import * as Primitive from '@radix-ui/react-popover';

export const Popover = Primitive.Root;
export const PopoverTrigger = Primitive.Trigger;

export function PopoverContent({ align = 'start', sideOffset = 6, ...props }: ComponentProps<typeof Primitive.Content>) {
	return (
		<Primitive.Portal>
			<Primitive.Content data-slot="popover-content" align={align} sideOffset={sideOffset}
				collisionPadding={12} {...props} />
		</Primitive.Portal>
	);
}
