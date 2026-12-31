// Based on shadcn/ui's new-york-v4 combobox-demo (MIT, public/licenses/shadcn.txt).
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, ChevronDown, Tags } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './command';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface PickerProps {
	options: { tag: string; count: number }[];
	value: string;
	onChange: (value: string) => void;
}

function TagPicker({ options, value, onChange }: PickerProps) {
	const [open, setOpen] = useState(true);
	const display = value || '全部标签';
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger className="tag-trigger field" aria-label={`按标签筛选：${display}`} data-filtered={!!value}
				onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>
				<Tags size={16} aria-hidden /><span>{display}</span><ChevronDown size={15} aria-hidden />
			</PopoverTrigger>
			<PopoverContent aria-label="按标签筛选">
				<Command label="筛选标签" loop defaultValue={display}>
					<CommandInput placeholder="查找标签…" aria-label="查找标签" />
					<CommandList>
						<CommandEmpty>没有找到标签，换个词试试。</CommandEmpty>
						<CommandGroup>
							{options.map(({ tag, count }) => (
								<CommandItem key={tag} value={tag || '全部标签'} data-checked={tag === value}
									onSelect={() => { onChange(value === tag ? '' : tag); setOpen(false); }}>
									{tag || '全部标签'}
									{tag === value ? <Check size={16} className="tick" aria-label="已选" /> : <span className="count">{count}</span>}
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

export function mountPicker(el: HTMLElement, props: PickerProps) {
	const root = createRoot(el);
	const update = (value: string) => root.render(<TagPicker {...props} value={value} />);
	update(props.value);
	return update;
}
