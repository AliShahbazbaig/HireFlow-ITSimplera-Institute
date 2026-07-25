import 'dotenv/config'
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder} from '@nestjs/swagger'
import { RedisIOAdapter } from './redis-io.adapter';
import * as jwt from 'jsonwebtoken'

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({
      whitelist:true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
  }));

  const redisIoAdapter = new RedisIOAdapter(app);
  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  const config= new DocumentBuilder()
    .setTitle('HireFlow API')
    .setDescription('AI-powered job board API - Auth, Jobs, and Applications endpoints')
    .setVersion('1.0')
    .addBearerAuth()
    .build()

    const document=SwaggerModule.createDocument(app,config);
    SwaggerModule.setup('api',app,document)

    app.use('/admin/queues', (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Unauthorized: no token provided' });
      }

      const token = authHeader.replace('Bearer ', '');

      try {
        const payload: any = jwt.verify(token, process.env.JWT_ACCESS_SECRET as string);

        if (payload.role !== 'ADMIN') {
          return res.status(403).json({ message: 'Forbidden: Admins only' });
        }

        next();
      } catch {
        return res.status(401).json({ message: 'Unauthorized: invalid or expired token' });
      }
    });
    

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
