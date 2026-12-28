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
          className="mb-5 rounded-xl border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-5 text-sm text-success">
          {notice}
        </p>
      )}
    </>
  );
}
