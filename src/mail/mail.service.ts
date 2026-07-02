import { Injectable } from '@nestjs/common';
import { Verify } from 'crypto';
import * as nodemailer from "nodemailer"

@Injectable()
export class MailService {
    private transpoter = nodemailer.createTransport({
        host:process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        auth:{
            user:process.env.MAIL_USER,
            pass:process.env.MAIL_PASS,
        },
    });

    async sendOtp(email:string,otp:string){
        await this.transpoter.sendMail({
            from:process.env.MAIL_FROM,
            to:email,
            subject:"Verify Your Email",
            html:`<p>Your verification code is: <b>${otp}</b>. It expires in 10 minutes.</p>`,

        });
    }
}
