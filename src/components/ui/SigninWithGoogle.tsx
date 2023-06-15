import { signIn } from "next-auth/react";

const SigninWithGoogle = () => {
  return (
    <div className="grid place-items-center p-4">
      <button
        aria-label="Continue with google"
        role="button"
        onClick={() => void signIn('google')}
        className="flex items-center rounded-lg border border-gray-700 bg-white px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-1"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://tuk-cdn.s3.amazonaws.com/can-uploader/sign_in-svg2.svg"
          alt="google"
        />
        <p className="ml-4 text-base font-medium text-gray-700">
          Continue with Google
        </p>
      </button>
    </div>
  );
};
export default SigninWithGoogle;
