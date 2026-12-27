import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class DatabaseReachable {
  constructor(private readonly dataSource: DataSource) {}

  // One query, SELECT 1: no table and no index is needed to ask.
  async reachable(): Promise<boolean> {
    try {
      await this.dataSource.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
