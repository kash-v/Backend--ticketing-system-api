import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

export function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } 
  
  catch (error) {
  console.error(error);

  return Response.json(
    { message: "Server error" },
    { status: 500 }
  );
}
}