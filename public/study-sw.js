// StudyMate PWA
// Batch 22.1

self.addEventListener("fetch", event => {
  const req = event.request;

  const url = new URL(req.url);

  // Only handle selected page navigations

  if (
    req.method !== "GET" ||
    req.mode !== "navigate" ||
    url.origin !== self.location.origin ||
    ![
      "/",
      "/dashboard",
      "/dashboard/admin"
    ].includes(url.pathname)
  ) {
    return;
  }

  event.respondWith(
    fetch(req).catch(() => {
      const html = `
        <!doctype html>
        <html lang="en">
          <head>
            <meta charset="utf-8">

            <meta
              name="viewport"
              content="width=device-width, initial-scale=1"
            >

            <title>StudyMate — Offline</title>

            <style>
              * {
                box-sizing: border-box;
              }

              body {
                margin: 0;
                min-height: 100vh;
                background: #f7f8fc;
                color: #19223b;
                font-family: system-ui, sans-serif;
                display: grid;
                place-items: center;
                padding: 24px;
              }

              main {
                background: white;
                border: 1px solid #e4e7f0;
                padding: 36px 26px;
                border-radius: 24px;
                text-align: center;
                max-width: 420px;
                width: 100%;
                box-shadow: 0 12px 40px #30227810;
              }

              .logo {
                display: grid;
                place-items: center;
                margin: 0 auto 22px;
                width: 72px;
                height: 72px;
                background: #5038ed;
                color: white;
                border-radius: 20px;
                font-size: 34px;
              }

              h1 {
                font-size: 26px;
                margin: 0 0 12px;
              }

              p {
                font-size: 15px;
                color: #64748b;
                line-height: 1.7;
              }

              a {
                display: inline-block;
                text-decoration: none;
                background: #5038ed;
                color: white;
                padding: 14px 28px;
                border-radius: 12px;
                font-weight: 600;
                margin-top: 12px;
              }

              small {
                display: block;
                margin-top: 28px;
                color: #64748b;
              }

              @media (prefers-color-scheme: dark) {
                body {
                  background: #0f172a;
                  color: #f8fafc;
                }

                main {
                  background: #172039;
                  border-color: #34415e;
                }

                p, small {
                  color: #aebbd0;
                }
              }
            </style>
          </head>

          <body>
            <main>
              <div class="logo">S</div>

              <h1>Unable to connect</h1>

              <p>
                Check your internet connection
                and try again.
              </p>

              <a href="/">Try again</a>

              <small>
                StudyMate · HSTU CSE 24
              </small>
            </main>
          </body>
        </html>
      `;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    })
  );
});
