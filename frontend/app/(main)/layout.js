import MainLayout from "@frontend/components/Layout/MainLayout";

export default function MainGroupLayout({ children }) {
    return (
        <MainLayout>
            {children}
        </MainLayout>
    );
}
