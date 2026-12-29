type RoomFeedbackProps = {
  error?: string | null;
  notice?: string;
};

export function RoomFeedback({ error, notice }: RoomFeedbackProps) {
  return (
    <>
      {error && (
        <p
          role="alert"
          className="mb-6 rounded-xs border border-danger bg-surface px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-6 border-l-2 border-success bg-surface px-4 py-2.5 text-sm text-success"
        >
          {notice}
        </p>
      )}
    </>
  );
}
