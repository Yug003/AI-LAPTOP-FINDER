export const metadata = {
  title: 'Maintenance | Laptop Finder',
};

export default function MaintenancePage() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ textAlign: 'center', maxWidth: 640 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Under Maintenance</h1>
        <p style={{ color: '#666' }}>
          We&apos;re performing scheduled updates to improve your experience. Please check back soon.
        </p>
      </div>
    </main>
  );
}
