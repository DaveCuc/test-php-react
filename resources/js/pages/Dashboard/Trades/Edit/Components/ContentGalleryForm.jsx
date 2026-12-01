import React, { useState } from "react";
import { router } from "@inertiajs/react";
import { ImageIcon, PlusCircle, Trash2 } from "lucide-react";

import { Button } from "@/Components/ui/button";
import { CustomFileUpload } from "@/Components/CustomFileUpload";
import { optimizeImages } from "@/lib/image-optimizer";

const GALLERY_LIMIT = 10;

export function ContentGalleryForm({ initialData, tradeId }) {
    const [isEditing, setIsEditing] = useState(false);
    const [files, setFiles] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [errorMessage, setErrorMessage] = useState("");

    const gallery = initialData.gallery_images || [];
    const remainingSlots = Math.max(GALLERY_LIMIT - gallery.length, 0);

    const onUpload = async (e) => {
        e.preventDefault();

        if (!files.length || !remainingSlots) {
            return;
        }

        setIsLoading(true);
        setErrorMessage("");

        const nextFiles = await optimizeImages(files.slice(0, remainingSlots));
        const formData = new FormData();

        nextFiles.forEach((image, index) => {
            formData.append(`images[${index}]`, image);
        });

        router.post(
            `/directory/trades/${tradeId}/gallery-image`,
            formData,
            {
                preserveScroll: true,
                onProgress: (e) => setProgress(e.percentage),
                onSuccess: () => {
                    setFiles([]);
                    setIsLoading(false);
                    setProgress(0);
                    setErrorMessage("");
                    setIsEditing(false);
                },
                onError: (errors) => {
                    setIsLoading(false);
                    setProgress(0);
                    const firstError = Object.values(errors || {})[0];
                    setErrorMessage(firstError || "No se pudieron subir las fotografías. Verifica formato y tamaño.");
                },
            },
        );
    };

    const onDelete = (imageUrl) => {
        setIsLoading(true);

        router.delete(`/directory/trades/${tradeId}/gallery-image`, {
            data: { image_url: imageUrl },
            preserveScroll: true,
            onSuccess: () => setIsLoading(false),
            onError: () => setIsLoading(false),
        });
    };

    return (
        <div className="relative mt-6 rounded-none border border-brand-soft bg-white p-4 shadow-sm">
            <div className="font-medium flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-x-2">
                    Fotografías del negocio
                    {gallery.length > 0 && (
                        <div className="flex items-center justify-center rounded-none bg-brand px-2 py-0.5 text-xs font-bold text-white uppercase tracking-wider">
                            Completado
                        </div>
                    )}
                </div>
                <Button
                    onClick={() => setIsEditing((current) => !current)}
                    variant={isEditing ? "destructive" : "outline"}
                    className={isEditing
                        ? "rounded-none font-bold uppercase tracking-wider"
                        : "border-brand text-brand bg-white hover:bg-brand hover:text-white rounded-none font-bold uppercase tracking-wider"}
                >
                    {isEditing ? "Cerrar" : <><PlusCircle className="mr-2 h-4 w-4" />Gestionar</>}
                </Button>
            </div>

            <p className="mt-2 text-xs text-brand-ink">Límite de 10 fotografías ({gallery.length}/{GALLERY_LIMIT}).</p>
            {!!files.length && (
                <p className="mt-1 text-xs text-brand-ink">Seleccionadas: {files.length} fotografía{files.length === 1 ? "" : "s"}.</p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                {gallery.length ? (
                    gallery.map((imageUrl) => (
                        <div key={imageUrl} className="relative overflow-hidden rounded-none border bg-white">
                            <img src={imageUrl} alt="Contenido del negocio" className="h-28 w-full object-cover" />
                            {isEditing && (
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="sm"
                                    className="absolute right-2 top-2"
                                    onClick={() => onDelete(imageUrl)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="col-span-full flex h-28 items-center justify-center rounded-none border bg-white text-sm text-brand-ink">
                        <ImageIcon className="mr-2 h-4 w-4" />
                        Sin fotografías de contenido
                    </div>
                )}
            </div>

            {isEditing && (
                <form onSubmit={onUpload} className="mt-4 space-y-4">
                    <CustomFileUpload
                        id="trade-gallery-upload"
                        accept="image/*"
                        multiple={true}
                        file={files}
                        progress={progress}
                        onChange={(e) => {
                            setFiles(Array.from(e.target.files || []));
                            setErrorMessage("");
                        }}
                        isLoading={isLoading}
                    />
                    {errorMessage && (
                        <p className="text-sm font-medium text-red-600">{errorMessage}</p>
                    )}
                    <Button disabled={!files.length || isLoading || !remainingSlots} type="submit" className="w-full md:w-auto rounded-none bg-brand text-white hover:bg-brand-darker font-bold uppercase tracking-wider">
                        Subir y Guardar{files.length > 1 ? "s" : ""}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                        JPG, PNG o WebP · máx. 15 MB por fotografía (se optimizan automáticamente al subir).
                    </p>
                </form>
            )}
        </div>
    );
}
