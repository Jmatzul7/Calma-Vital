export const RELATIONS = [
  { id: 'yo', label: 'Para mí', icon: '🙋' },
  { id: 'hijo', label: 'Hijo o hija', icon: '🧒' },
  { id: 'pareja', label: 'Mi pareja', icon: '💞' },
  { id: 'padres', label: 'Madre o padre', icon: '🧓' },
  { id: 'otro', label: 'Otra persona', icon: '🤝' },
] as const;

export const AVATARS = ['🌿', '🌻', '🌊', '🌙', '☀️', '🦋', '🐢', '🐱', '🐶', '🦉', '🍀', '🌸'] as const;

export const COLORS = [
  { id: 'verde', label: 'Verde', value: '#9fc7b1' },
  { id: 'celeste', label: 'Celeste', value: '#a8d4f0' },
  { id: 'arena', label: 'Arena', value: '#e3cf9f' },
  { id: 'coral', label: 'Coral', value: '#f3b9a5' },
  { id: 'lila', label: 'Lila', value: '#cdbfe6' },
  { id: 'rosa', label: 'Rosa', value: '#f1bcd0' },
] as const;

export const relationLabel = (id: string) => RELATIONS.find((r) => r.id === id)?.label ?? 'Otra persona';
export const colorValue = (id: string) => COLORS.find((c) => c.id === id)?.value ?? COLORS[0].value;
