import { Injectable } from '@nestjs/common';
import { createClient,SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
    private client :SupabaseClient;
    private readonly bucketName='resumes';
    constructor(){
        this.client=createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_KEY!,
        )
    }

    async uploadResume(fileBuffer:Buffer,fileName:string,mimeType:string){

        const filePath=`${Date.now()}-${fileName}`;

        const {data,error}=await this.client.storage.from(this.bucketName).upload(
            filePath,
            fileBuffer,
            {
                contentType:mimeType,
                upsert:false,
            });

        if(error){
            throw new Error(`Resume upload Faild: ${error.message}`);
        }
        return data.path
    }
    
    async getSignedUrl(filePath:string,expireSeconds: number=3600){
        const{data,error}=await this.client.storage.from(this.bucketName).createSignedUrl(filePath,expireSeconds);
        if(error){
            throw new Error(`Faild to generate URL: ${error.message}`);   
        }

        return data.signedUrl
    }
}
