export default async function makeDyRequest (dyOptions, method = 'POST') {
  const response = await fetch('/apps/dy-proxy/variations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dyOptions),
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Network response was not ok');
  }

  return response
}
