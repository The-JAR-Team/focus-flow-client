import { useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'react-toastify';
import useServerData from '../hooks/useServerData';
import useSession from '../hooks/useSession';
import {
  FAVORITES, addItemToGroup, fetchFavoriteIds, removeItemFromGroup,
} from '../services/groupService';

const FavoritesStar = ({ playlistId }) => {
  const { isGuest } = useSession();
  const { data: ids } = useServerData(fetchFavoriteIds, 'groups');
  const [isSaving, setIsSaving] = useState(false);
  if (isGuest || !ids) return null;

  const isFavorite = ids.includes(playlistId);
  const handleToggle = async () => {
    setIsSaving(true);
    try {
      await (isFavorite ? removeItemFromGroup : addItemToGroup)(FAVORITES, 'playlist', playlistId);
    } catch (error) {
      toast.error(error.message);
    }
    setIsSaving(false);
  };

  const label = isFavorite ? 'Remove from favorites' : 'Add to favorites';
  return (
    <button type="button" className="icon-button" onClick={handleToggle} disabled={isSaving} title={label} aria-label={label} aria-pressed={isFavorite}>
      <Star aria-hidden />
    </button>
  );
};

export default FavoritesStar;
