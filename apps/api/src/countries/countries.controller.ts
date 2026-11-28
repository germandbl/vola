import { Controller, Get } from '@nestjs/common';
import type { Country } from '@vola/shared';
import { Public } from '../auth/public.decorator.js';
import { CountriesService } from './countries.service.js';

@Controller('countries')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  // Público: el formulario para pedir una cuenta pregunta el país antes de que exista el usuario.
  @Public()
  @Get()
  findAll(): Promise<Country[]> {
    return this.countriesService.findAll();
  }
}
