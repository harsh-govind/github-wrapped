export default function Loading() {
  return (
    <main className="notice">
      <div className="gantry">
        <div className="sign" role="status">
          <h1>Driving through the year</h1>
          <p className="sign-lead">Reading contributions, commits and pull requests from GitHub.</p>
        </div>
      </div>
      <div className="road road-moving" aria-hidden="true" />
    </main>
  );
}
