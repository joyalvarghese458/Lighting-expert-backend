import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { PrismaService } from "src/prisma/prisma.service";

@Injectable()
export class AuthService {
    constructor(private prisma: PrismaService, private jwt: JwtService) { }

    async seedDefaultUser() {
        const email = "admin@test.com";
        const existing = await this.prisma.user.findUnique({ where: { email } });
        if (existing) return;

        const hashed = await bcrypt.hash("admin123", 10);
        await this.prisma.user.create({
            data: { email, password: hashed, name: "Admin" },
        });
    }

    async login(email: string, password: string) {
        const user = await this.prisma.user.findUnique({ where: { email } });
        if (!user) throw new UnauthorizedException("Invalid credentials");

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) throw new UnauthorizedException("Invalid credentials");

        const payload = { sub: user.id, email: user.email };
        const access_token = await this.jwt.signAsync(payload);

        return { access_token };
    }

    async me(userId: number) {
        return this.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, name: true, createdAt: true },
        });
    }
}
