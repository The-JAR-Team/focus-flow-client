import { useCallback, useState } from 'react';
import useServerData from '../hooks/useServerData';
import { fetchMySessions, fetchOthersSessions } from '../services/watchService';
import FocusChart from './FocusChart';
import Segmented from './Segmented';
import Spinner from './Spinner';

const COMPARISONS = [
  { id: 'none', label: 'Nothing' },
  { id: 'earlier', label: 'My earlier sessions' },
  { id: 'others', label: 'Other viewers' },
];

/** The latest viewing, on its own or next to an average of others. */
function FocusHistory({ videoId, durationSeconds }) {
  const [comparison, setComparison] = useState('none');
  const load = useCallback(async () => {
    const [mine, others] = await Promise.all([
      fetchMySessions(videoId), comparison === 'others' ? fetchOthersSessions(videoId) : [],
    ]);
    return { mine, others };
  }, [videoId, comparison]);
  const { data, error, retry } = useServerData(load);

  if (error) {
    return (
      <p className="notice problem" role="alert">
        {error.message}
        <button type="button" onClick={retry}>Try again</button>
      </p>
    );
  }
  if (!data) return <Spinner message="Loading your focus history" />;

  const earlier = data.mine.slice(0, -1);
  const compared = {
    none: null,
    earlier: { label: `Average of ${earlier.length} earlier`, sessions: earlier },
    others: { label: `Average of ${data.others.length} other viewers`, sessions: data.others },
  }[comparison];

  return (
    <div className="focus-history">
      <div className="field">
        <span className="field-label">Compare with</span>
        <Segmented label="Compare with" options={COMPARISONS} value={comparison} onChange={setComparison} />
      </div>
      <FocusChart session={data.mine.at(-1)} compared={compared} durationSeconds={durationSeconds} />
    </div>
  );
}

export default FocusHistory;
