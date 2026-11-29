# React + Vite

## Production

Run `npm run build` in the `frontend` directory to create `frontend/dist`. Set
`NODE_ENV=production` when starting the backend from `Backend`; it serves this
build and the API from the same origin. The frontend uses same-origin API
requests by default. Set `VITE_API_BASE_URL` before building only when the API
is hosted on a different origin.

## Deploying to Vercel

Import the repository into Vercel with the repository root as the project root.
The root `vercel.json` builds this frontend, routes `/api/*` to the Express
serverless function, and sends other paths to the SPA entry point. Keep
`VITE_API_BASE_URL` unset so the frontend uses the same-origin API.

Add these backend environment variables in the Vercel project settings:
`MONGO_URL`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET`.
Configure `EMAIL_USER` and `EMAIL_PASS` as well if order emails are needed.
Vercel provides `NODE_ENV`; `PORT` and `FRONTEND_URL` are not needed for this
same-origin deployment. Redeploy after setting or changing environment values.

Product image uploads use temporary storage and are sent to Cloudinary; do not
rely on the function filesystem for persistent uploads.
Never add backend secrets to a `VITE_` variable; Vite exposes those variables
to browser code. Keep payment and service secrets in backend/Vercel environment
variables without the `VITE_` prefix.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
