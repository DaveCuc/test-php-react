<?php

namespace Tests\Feature;

use App\Models\Directorio;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DirectoryTradeUploadTest extends TestCase
{
    use RefreshDatabase;

    private function createUserAndTrade(): array
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
        ]);

        $trade = Directorio::create([
            'user_id' => $user->id,
            'comercial_name' => 'Negocio de Prueba',
            'status' => 'draft',
            'is_published' => false,
        ]);

        return [$user, $trade];
    }

    public function test_owner_can_upload_main_image_above_4mb_up_to_15mb(): void
    {
        Storage::fake('public');
        [$user, $trade] = $this->createUserAndTrade();

        $file = UploadedFile::fake()->image('portada.jpg')->size(6144);

        $response = $this->actingAs($user)
            ->post("/directory/trades/{$trade->id}/image", [
                'image' => $file,
            ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $trade->refresh();
        $this->assertNotNull($trade->image_url);
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $trade->image_url));
    }

    public function test_main_image_above_15mb_is_rejected_with_validation_error(): void
    {
        Storage::fake('public');
        [$user, $trade] = $this->createUserAndTrade();

        $file = UploadedFile::fake()->image('gigante.jpg')->size(16000);

        $response = $this->actingAs($user)
            ->post("/directory/trades/{$trade->id}/image", [
                'image' => $file,
            ]);

        $response->assertSessionHasErrors('image');
        $this->assertNull($trade->fresh()->image_url);
    }

    public function test_owner_can_upload_gallery_images_above_4mb(): void
    {
        Storage::fake('public');
        [$user, $trade] = $this->createUserAndTrade();

        $files = [
            UploadedFile::fake()->image('foto1.jpg')->size(5120),
            UploadedFile::fake()->image('foto2.png')->size(6144),
        ];

        $response = $this->actingAs($user)
            ->post("/directory/trades/{$trade->id}/gallery-image", [
                'images' => $files,
            ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $trade->refresh();
        $this->assertCount(2, $trade->gallery_images ?? []);
    }

    public function test_owner_can_upload_webp_and_pdf_certificates_up_to_10mb(): void
    {
        Storage::fake('public');
        [$user, $trade] = $this->createUserAndTrade();

        $pdf = UploadedFile::fake()->create('certificado.pdf', 8192, 'application/pdf');
        $webp = UploadedFile::fake()->create('distintivo.webp', 6144, 'image/webp');

        $this->actingAs($user)
            ->post("/directory/trades/{$trade->id}/certificates", [
                'name' => 'Certificado PDF',
                'file' => $pdf,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->actingAs($user)
            ->post("/directory/trades/{$trade->id}/certificates", [
                'name' => 'Distintivo WebP',
                'file' => $webp,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertCount(2, $trade->certificates()->get());
    }
}
