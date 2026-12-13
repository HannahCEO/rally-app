export default function Setup() {
  return (
    <div className="center">
      <div className="box card">
        <span className="eb">Almost there</span>
        <h3>Connect the database</h3>
        <p className="note">
          The dashboard can’t find its Supabase keys. In the “dashboard” folder, copy “.env.example” to a new file
          named “.env.local”, paste in your Supabase URL and anon key (the same two as the app), then restart the dashboard.
        </p>
      </div>
    </div>
  );
}
