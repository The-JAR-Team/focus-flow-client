// Who can see a playlist. The server knows the same three ids.
export const PERMISSIONS = [
  { id: 'unlisted', label: 'Unlisted', description: 'Only people with the link can see this playlist.' },
  { id: 'public', label: 'Public', description: 'Everyone can see this playlist.' },
  { id: 'private', label: 'Private', description: 'Only you can see this playlist.' },
];

export const permissionLabel = (id) => PERMISSIONS.find((permission) => permission.id === id)?.label || id;
