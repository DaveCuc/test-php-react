import React, { useState } from "react";
import { router } from "@inertiajs/react";
import { Pencil, PlusCircle, ImageIcon } from "lucide-react";

import { Button } from "@/Components/ui/button";
import { CustomFileUpload } from "@/Components/CustomFileUpload";
import { optimizeImage } from "@/lib/image-optimizer";

export const ImageForm = ({ initialData, tradeId }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [file, setFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [errorMessage, setErrorMessage] = useState("");

    const toggleEdit = () => {
        setIsEditing((current) => !current);
        setErrorMessage("");
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!file) return;

        setIsLoading(true);
        setErrorMessage("");

        const optimizedFile = await optimizeImage(file);

        router.post(
            `/directory/trades/${tradeId}/image`,
            { image: optimizedFile },
            {
                preserveScroll: true,
                onProgress: (e) => setProgress(e.percentage),
                onSuccess: () => {
                    setIsLoading(false);
                    setProgress(0);
                    setFile(null);
                    setErrorMessage("");
                    toggleEdit();
                },
                onError: (errors) => {
                    setIsLoading(false);
                    setProgress(0);
                    const firstError = Object.values(errors || {})[0];
                    setErrorMessage(firstError || "No se pudo subir la imagen. Verifica el formato y tamaño.");
                },
            },
        );
    };

    return (
        <div className="relative mt-6 rounded-none border border-brand-soft bg-white p-4 shadow-sm">
            <div className="font-medium flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-x-2">
                    Foto del negocio
                    {initialData.image_url && (
                        <div className="flex items-center justify-center rounded-none bg-brand px-2 py-0.5 text-xs font-bold text-white uppercase tracking-wider">
                            Completado
                        </div>
                    )}
                </div>
                <Button 
                    onClick={toggleEdit} 
                    variant={isEditing ? "destructive" : "outline"}
                    className={isEditing 
                        ? "rounded-none font-bold uppercase tracking-wider" 
                        : "border-brand text-brand bg-white hover:bg-brand hover:text-white rounded-none font-bold uppercase tracking-wider"}
                >
                    {isEditing && <>Cancelar</>}
                    {!isEditing && !initialData.image_url && (
                        <>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Agregar imagen
                        </>
                    )}
                    {!isEditing && initialData.image_url && (
                        <>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar imagen
                        </>
                    )}
                </Button>
            </div>

            {!isEditing &&
                (!initialData.image_url ? (
                    <div className="mt-2 flex h-60 items-center justify-center rounded-none bg-brand-pale">
                        <ImageIcon className="h-10 w-10 text-brand-ink" />
                    </div>
                ) : (
                    <div className="relative mt-2 aspect-video">
                        <img
                            alt="Negocio"
                            className="h-full w-full rounded-none object-cover"
                            src={initialData.image_url}
                        />
                    </div>
                ))}

            {isEditing && (
                <form onSubmit={onSubmit} className="mt-4 space-y-4">
                    <CustomFileUpload
                        id="trade-image-upload"
                        accept="image/*"
                        file={file}
                        onChange={(e) => {
                            setFile(e.target.files?.[0] || null);
                            setErrorMessage("");
                        }}
                        isLoading={isLoading}
                        progress={progress}
                    />
                    {errorMessage && (
                        <p className="text-sm font-medium text-red-600">{errorMessage}</p>
                    )}
                    <Button disabled={!file || isLoading} type="submit" className="w-full md:w-auto rounded-none bg-brand text-white hover:bg-brand-darker font-bold uppercase tracking-wider w-full">
                        Guardar imagen
                    </Button>
                    <div className="mt-4 text-xs text-muted-foreground">
                        Se recomienda una relación de aspecto de 16:9 (JPG, PNG o WebP · máx. 15 MB; se optimiza automáticamente al subir).
                    </div>
                </form>
            )}
        </div>
    );
};
