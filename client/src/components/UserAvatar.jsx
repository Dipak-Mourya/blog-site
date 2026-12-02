import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { accentFor } from '@/utils';
import { cn } from '@/lib/utils';

// Coloured circle with the first letter of the name
export default function UserAvatar({ name = '?', className }) {
  return (
    <Avatar className={cn('size-8', className)}>
      <AvatarFallback className={cn('font-semibold text-white', accentFor(name).avatar)}>
        {name.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
