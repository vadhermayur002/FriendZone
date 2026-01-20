export default function IncomingCall({ accept, reject }) {
  return (
    <div className="incoming-call">
      <h3>Incoming Call</h3>
      <button onClick={accept}>Accept</button>
      <button onClick={reject}>Reject</button>
    </div>
  );
}
