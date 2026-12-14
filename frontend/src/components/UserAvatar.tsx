import Avatar from '@mui/material/Avatar';
import type { User } from '@/lib/api';
import { tokens } from '@/lib/theme';

/** Foto de perfil, ou as iniciais quando a pessoa não enviou foto. */
export function UserAvatar({ user, size = 32 }: { user: User; size?: number }) {
  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
  return (
    <Avatar
      src={user.avatarUrl ?? undefined}
      alt={`${user.firstName} ${user.lastName}`}
      slotProps={{ img: { referrerPolicy: 'no-referrer' } }}
      sx={{ width: size, height: size, fontSize: size * 0.4, bgcolor: tokens.accent, fontWeight: 700 }}
    >
      {initials}
    </Avatar>
  );
}
