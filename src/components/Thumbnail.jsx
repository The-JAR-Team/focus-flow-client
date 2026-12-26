import { useState } from 'react';
import { Play } from 'lucide-react';

/** A YouTube thumbnail, or a plain tile without a connection. The title is always next to it. */
function Thumbnail({ videoId, quality = 'hqdefault' }) {
  const [failedId, setFailedId] = useState(null);
  return (
    <div className="thumbnail">
      {failedId === videoId ? <Play aria-hidden /> : (
        <img
          src={`https://img.youtube.com/vi/${videoId}/${quality}.jpg`}
          alt=""
          loading="lazy"
          onError={() => setFailedId(videoId)}
        />
      )}
    </div>
  );
}

export default Thumbnail;
