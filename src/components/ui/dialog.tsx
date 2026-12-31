// shadcn/ui new-york-v4/dialog · MIT, public/licenses/shadcn.txt
import type { ComponentProps } from 'react';
import * as Primitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export const Dialog = Primitive.Root;
export const DialogTitle = Primitive.Title;

export function DialogContent({ children, ...props }: ComponentProps<typeof Primitive.Content>) {
	return (
		<Primitive.Portal>
			<Primitive.Overlay data-slot="dialog-overlay" />
			<Primitive.Content data-slot="dialog-content" {...props}>
				{children}
				<Primitive.Close data-slot="dialog-close" aria-label="关闭搜索"><X size={17} /></Primitive.Close>
			</Primitive.Content>
		</Primitive.Portal>
	);
}
