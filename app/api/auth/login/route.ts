import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const GET = async () => {
  return Response.json({ alive: true });
};

export async function POST(req: Request) {
  const fail = () => Response.json({ message: "Auth failed" }, { status: 401 });

  try {
    const payload = await req.json();
    const { email, password } = payload;

    const targetUser = await prisma.user.findUnique({
      where: { email: email?.toLowerCase() },
      include: { role: true },
    });

    if (!targetUser) return fail();

    const valid = await bcrypt.compare(password, targetUser.password);
    if (!valid) return fail();



    const key = process.env.JWT_SECRET;
    if (!key) return Response.json({ error: "Config missing" }, { status: 500 });

    const sessionToken = jwt.sign(
      { 
        sub: targetUser.id, 
        usr_rl: targetUser.role.name 
      },
      key,
      { expiresIn: "24h" }
    );


    return Response.json({ 
      status: "success",
      token: sessionToken 
    });

  } 
  
  catch (e) {
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
}