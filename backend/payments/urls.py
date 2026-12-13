"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.urls import path
from payments import views

urlpatterns = [
    path(
        'create/<int:rental_id>/',
        views.PaymentCreateView.as_view(),
        name='payment-create'
    ),

    path(
        'tenant/',
        views.TenantPaymentListView.as_view(),
        name='tenant-payments'
    ),

    path(
        'owner/',
        views.OwnerPaymentListView.as_view(),
        name='owner-payments'
    ),

    path(
        'update/<int:payment_id>/',
        views.PaymentUpdateView.as_view(),
        name='payment-update'
    ),
]
