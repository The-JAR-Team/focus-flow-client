import Spinner from './Spinner';

/** Stands in for a quiz or summary until it is ready. `noun` is "quiz" or "summary". */
function ContentStatus({ content, noun }) {
  if (content.status === 'loading') return <Spinner message={`Loading the ${noun}`} />;
  if (content.status === 'pending') {
    return <Spinner message={`The ${noun} is being made. This can take a few minutes, and it appears here by itself.`} />;
  }
  if (content.status === 'error') {
    return (
      <p className="notice problem" role="alert">
        {content.message}
        <button type="button" onClick={content.retry}>Try again</button>
      </p>
    );
  }
  return null;
}

export default ContentStatus;
