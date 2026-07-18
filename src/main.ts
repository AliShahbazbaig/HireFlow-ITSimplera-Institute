import 'dotenv/config'
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder} from '@nestjs/swagger'
import { RedisIOAdapter } from './redis-io.adapter';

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
    

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
