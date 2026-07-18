import { JwtService } from "@nestjs/jwt";
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Socket,Server } from "socket.io";
import { Logger } from "@nestjs/common";

interface JwtPayLoad{
    sub:number
    email:string
    role:string
}

interface AuthenticatedSocket extends Socket{
    userId?:number
}

@WebSocketGateway({
    namespace:'/notifications',
    cors:{origin:'*'},
})
export class NotificationsGateway implements OnGatewayConnection,OnGatewayDisconnect{
    @WebSocketServer()
    server:Server

    private readonly logger=new Logger(NotificationsGateway.name);

    constructor(private readonly jwtService: JwtService) {}

    async handleConnection(client: AuthenticatedSocket) {
        try{
            const token=client.handshake.auth?.token ||  (client.handshake.query.token as string);

            if(!token){
                this.logger.warn(`Rejected socket ${client.id}:no token in handshake`)
                client.disconnect()
                return
            }
            const secret=process.env.JWT_ACCESS_SECRET
            if(!secret){
                throw new Error("JWT access secert is not defined.")
            }

            const payload= this.jwtService.verify<JwtPayLoad>(token,{secret})

            client.userId=payload.sub
            client.join(`user:${payload.sub}`)

            this.logger.log(`Socket ${client.id} authenticated as user ${payload.sub} joined room user ${payload.sub}`)
        }catch(err){
            this.logger.warn(`Rejected socket ${client.id}.Invalid or expired token`)
            client.disconnect()
        }
    }

    handleDisconnect(client: AuthenticatedSocket) {
        this.logger.log(`Socket ${client.id} disconected`)
    }

    emitToUser(userId:number,notification:unknown){
        this.server.to(`user:${userId}`).emit('notification',notification)
    }
} 
