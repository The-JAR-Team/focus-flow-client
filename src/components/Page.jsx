import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Spinner from './Spinner';

export function Page({ narrow = false, children, ...props }) {
  return <main className={narrow ? 'page narrow' : 'page'} {...props}>{children}</main>;
}

/** `back` is { to, label, state? }. Children are the page's actions. */
export function PageHeader({ title, back, meta, children }) {
  return (
    <>
      {back && (
        <Link to={back.to} state={back.state} className="back-link">
          <ArrowLeft className="flips" aria-hidden />
          <bdi>{back.label}</bdi>
        </Link>
      )}
      <div className="page-header">
        <div>
          <h1><bdi>{title}</bdi></h1>
          {meta && <p className="muted">{meta}</p>}
        </div>
        {children && <div className="button-row">{children}</div>}
      </div>
    </>
  );
}

export function LoadingPage({ message }) {
  return <Page><Spinner message={message} /></Page>;
}

/** Something could not be shown. `error` is the text explaining it. */
export function ErrorPage({ title, error, back, onRetry }) {
  return (
    <Page narrow>
      <PageHeader title={title} back={back} />
      <p className="notice problem" role="alert">
        {error}
        {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
      </p>
    </Page>
  );
}
