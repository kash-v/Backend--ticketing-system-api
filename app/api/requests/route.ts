import { verifyToken } from "@/lib/verifyToken";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) {
    return Response.json({ error: "No session found" }, { status: 401 });
  }

  try {
    const token = auth.substring(7);
    const session = verifyToken(token);

    if (!session) {
      return Response.json({ error: "Session expired or invalid" }, { status: 401 });
    }

    return Response.json({ 
      ok: true,
      data: "Protected data access granted" 
    });
    
  } 
  
  catch (err) {
    return Response.json({ error: "Auth verification failed" }, { status: 500 });
  }
}