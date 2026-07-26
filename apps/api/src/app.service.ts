import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Welcome to Amdox Enterprise ERP Suite API!';
  }
}
